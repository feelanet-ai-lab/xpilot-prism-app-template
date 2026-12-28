import { once } from "node:events";
import { readFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { Agent, get } from "node:https";
import { posix } from "node:path";
import { text } from "node:stream/consumers";
import type {
  PrismAppsFile,
  PrismBoundResource,
  PrismGatewayBody,
  PrismGatewayList,
  PrismTableSource,
  PrismTableSummary,
} from "./prism-entities.type.mts";

// 게이트웨이의 HTTP API 를 부르는 곳. 이 앱에 연결된 DB 와 그 테이블의 엔티티 소스를 묻는다.
// 게이트웨이의 인증서는 VM 이 NODE_EXTRA_CA_CERTS 로 넣어 준 CA 로 확인한다.
//
// 아래 값과 규칙은 Prism DB 라이브러리(@feelanet/xpilot-prism-database)가 쓰는 것과 같다. 라이브러리에서 가져다 쓰지 않고
// 다시 적은 이유: 라이브러리는 모듈과 옵션 타입만 내보내고 이 값들은 내보내지 않는다.
// VM 런타임의 약속이 바뀌면 라이브러리의 상수와 여기를 함께 고친다.

const GATEWAY_HOST_ENV = "XPILOT_EGRESS_GATEWAY";
const APPLICATION_ID_ENV = "XPILOT_PRISM_APPLICATION_ID";
const EGRESS_TOKEN_PATH = "/var/run/secrets/xpilot-egress/token";
const APPS_ROOT = "/workspace/prism-apps";
const APPS_FILE = "apps.json";
const DATABASE_BINDING_TYPE = "application:database";
const GATEWAY_TIMEOUT_MS = 10_000;
const VM_ONLY_NOTE =
  "Prism databases are reachable only from inside a running Prism VM.";

// Prism 의 id 는 16진수와 '-' 로만 이뤄진다. 조회 주소에 넣는 값은 이 모양인지 먼저 본다.
export const PRISM_ID_PATTERN = /^[0-9a-fA-F-]+$/;

// VM 은 NODE_USE_ENV_PROXY=1 로 뜬다. 그러면 fetch 와 기본 agent 의 요청은 egress 프록시로 가고,
// 프록시는 클러스터 안의 게이트웨이 주소를 막는다. 직접 만든 Agent 의 요청만 프록시를 거치지 않는다.
const agent = new Agent();

// 지금 실행 중인 폴더가 어느 Prism 앱인지 찾는다.
// 환경 변수가 있으면 그 값을 쓰고, 없으면 /workspace/prism-apps/<앱 이름> 의 앱 이름으로 앱 목록에서 찾는다.
export function resolvePrismApplicationId(): string {
  const applicationId =
    process.env[APPLICATION_ID_ENV]?.trim() || findPrismApplicationId();

  if (!applicationId) {
    throw new Error(
      `Cannot tell which Prism application this is. Run the command from the app folder under ${APPS_ROOT}/<application>, or set ${APPLICATION_ID_ENV}.`,
    );
  }
  if (!PRISM_ID_PATTERN.test(applicationId)) {
    throw new Error(
      `"${applicationId}" is not a Prism application id. Check ${APPLICATION_ID_ENV}.`,
    );
  }
  return applicationId;
}

// 이 앱에 연결된 DB 가운데 DB id 가 같은 연결 줄. 앱 하나가 같은 DB 에 갖는 연결 줄은 하나뿐이다.
export async function findDatabaseBinding(
  applicationId: string,
  databaseId: string,
): Promise<PrismBoundResource> {
  const list = await getData<PrismGatewayList<PrismBoundResource>>(
    `/prism/applications/${applicationId}/bound-resources`,
  );
  const boundDatabases = (list.values ?? []).filter(
    (boundResource) => boundResource.type === DATABASE_BINDING_TYPE,
  );
  const boundDatabase = boundDatabases.find(
    (boundResource) => boundResource.target.id === databaseId,
  );
  if (!boundDatabase) {
    throw new Error(
      `Prism database ${databaseId} is not connected to this application. Connected databases: ${describeBoundDatabases(boundDatabases)}. Use one of these ids, or connect the database to this application in Prism.`,
    );
  }
  return boundDatabase;
}

// 연결된 DB 의 테이블 목록.
export async function findManyTables(
  applicationId: string,
  boundResourceId: string,
): Promise<PrismTableSummary[]> {
  const list = await getData<PrismGatewayList<PrismTableSummary>>(
    `/prism/applications/${applicationId}/bound-resources/${boundResourceId}/tables`,
  );
  return list.values ?? [];
}

// 테이블 하나의 엔티티 소스와 그 지문. 지문은 이 응답의 소스로 계산된 값이다.
export async function findOneTable(
  applicationId: string,
  boundResourceId: string,
  tableId: string,
): Promise<PrismTableSource> {
  return getData<PrismTableSource>(
    `/prism/applications/${applicationId}/bound-resources/${boundResourceId}/tables/${tableId}`,
  );
}

// GET 한 번을 보내고 응답의 data 를 돌려준다. 실패는 원인과 다음 행동을 담은 오류로 바꾼다.
async function getData<TData>(path: string): Promise<TData> {
  const response = await getResponse(`https://${readGatewayHost()}${path}`);
  const status = response.statusCode;
  const content = await text(response);

  if (status === 401 || status === 403) {
    throw new Error(`The Prism gateway refused this VM. ${VM_ONLY_NOTE}`);
  }

  const body = parseGatewayBody<TData>(content);
  if (status !== 200 || !body?.data) {
    throw new Error(
      `The Prism gateway answered ${status} for ${path}: ${body?.errorDetail ?? content}`,
    );
  }
  return body.data;
}

// 응답 헤더가 올 때까지 기다린다. 접속 실패와 시간 초과는 'error' 이벤트로 오고 once 가 그것을 던진다.
async function getResponse(url: string): Promise<IncomingMessage> {
  const request = get(url, {
    agent,
    headers: { authorization: `Bearer ${readEgressToken()}` },
    signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
  });

  try {
    const [response]: IncomingMessage[] = await once(request, "response");
    return response;
  } catch (error) {
    throw new Error(`Cannot reach the Prism gateway at ${url}: ${error}`);
  }
}

// 게이트웨이 앞단이 JSON 이 아닌 본문(예: 502 페이지)을 줄 수 있다. 그때는 본문을 그대로 알린다.
function parseGatewayBody<TData>(
  content: string,
): PrismGatewayBody<TData> | undefined {
  try {
    return JSON.parse(content);
  } catch {
    return undefined;
  }
}

function readGatewayHost(): string {
  const host = process.env[GATEWAY_HOST_ENV]?.trim();
  if (!host) {
    throw new Error(`${GATEWAY_HOST_ENV} is not set. ${VM_ONLY_NOTE}`);
  }
  return host;
}

// 토큰은 주기적으로 바뀐다. 값을 들고 있지 않고 요청마다 읽는다.
function readEgressToken(): string {
  const token = readTextFile(EGRESS_TOKEN_PATH)?.trim();
  if (!token) {
    throw new Error(
      `Cannot read the VM token at ${EGRESS_TOKEN_PATH}. ${VM_ONLY_NOTE}`,
    );
  }
  return token;
}

// 앱 폴더는 /workspace/prism-apps/<앱 이름> 이다. 그 아래 어디에서 실행하든 첫 폴더 이름이 앱 이름이다.
function findPrismApplicationId(): string | undefined {
  const [name] = posix.relative(APPS_ROOT, process.cwd()).split("/");
  if (!name || name === "..") {
    return undefined;
  }
  return readAppsFile()?.applications?.find((app) => app.uniqueName === name)
    ?.id;
}

// 앱 목록 파일이 없거나 깨져 있으면 undefined 다.
function readAppsFile(): PrismAppsFile | undefined {
  const content = readTextFile(posix.join(APPS_ROOT, APPS_FILE));
  if (!content) {
    return undefined;
  }

  try {
    return JSON.parse(content);
  } catch {
    return undefined;
  }
}

function readTextFile(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

// 오류 문구에 넣을 '이름 (DB id)' 목록. 명령에 적을 수 있는 값을 바로 보여 준다.
function describeBoundDatabases(boundDatabases: PrismBoundResource[]): string {
  if (boundDatabases.length === 0) {
    return "none";
  }
  return boundDatabases
    .map(({ target }) => `${target.displayName} (${target.id})`)
    .join(", ");
}
