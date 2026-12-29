// 엔티티를 받는 명령이 주고받는 값의 모양.

// 게이트웨이의 연결 줄 하나. id 는 연결 줄의 id 이고, DB 자체의 id 는 target.id 다.
export interface PrismBoundResource {
  id: string;
  type: string;
  target: { id: string; displayName: string };
}

// 게이트웨이의 테이블 목록 항목. 단건을 묻는 데 쓰는 id 와 이름만 읽는다.
export interface PrismTableSummary {
  id: string;
  schemaName: string;
  tableName: string;
}

// 게이트웨이의 테이블 단건에서 읽는 값.
// entityClass 는 Prism 이 만든 TypeORM 엔티티 소스이고 import 줄이 없다.
// view 이거나 기본 키로 쓸 컬럼이 없는 테이블은 entityClass 와 지문이 모두 null 이다.
export interface PrismTableSource {
  schemaName: string;
  tableName: string;
  entityClass: string | null;
  entityClassFingerprint: string | null;
}

// 게이트웨이 HTTP 응답의 공통 모양. 성공이면 data 에 값이, 실패면 errorDetail 에 사유가 온다.
export interface PrismGatewayBody<TData> {
  data?: TData;
  errorDetail?: string | string[];
}

// 목록 응답의 data.
export interface PrismGatewayList<TValue> {
  values?: TValue[];
}

// VM 이 /workspace/prism-apps/apps.json 에 적어 두는 앱 목록. uniqueName 은 앱 폴더 이름과 같다.
export interface PrismAppsFile {
  applications?: { id: string; uniqueName: string }[];
}

// 데코레이터를 내보내는 패키지 하나와 그 패키지가 내보내는 이름들.
export interface DecoratorPackage {
  name: string;
  exportNames: ReadonlySet<string>;
}

// entityClass 가 있는 테이블 하나. className 은 소스에서 읽은 class 이름이다.
export interface EntityTable {
  schemaName: string;
  tableName: string;
  entityClass: string;
  className: string;
  // 엔티티 폴더(apps/entity-core/src) 기준 경로. 구분자는 '/' 다.
  path: string;
}

// 쓸 파일 하나. path 는 엔티티 폴더(apps/entity-core/src) 기준이고 구분자는 '/' 다.
export interface EntityFile {
  path: string;
  content: string;
}

// DB 하나를 받아 만든 결과.
export interface DatabaseFiles {
  files: EntityFile[];
  // entityClass 가 없어 파일을 만들지 않은 테이블.
  tablesWithoutEntity: PrismTableSource[];
}
