import { DataSourceOptions } from "typeorm";

// 이 워크스페이스의 앱들이 쓰는 Prism DB 엔티티를 한곳에 등록한다.
// 키는 Prism DB id, 값은 그 DB 의 엔티티 목록이다.
//
//   export const APPLICATION_ENTITIES = {
//     "<Prism DB id>": SALES_ENTITIES,
//   };
//
// 이 파일의 두 객체는 손으로 채우지 않는다. 엔티티를 받는 명령이 DB 폴더를 쓰고 여기에 그 DB 의 줄을 더한다.
//
//   pnpm prism:entities <Prism DB id> <DB 폴더 이름>
//
// 앱은 이 파일의 두 객체를 PrismDatabaseModule.forRoot 의 entities · entityFingerprints 에 그대로 넘긴다.
// forRoot 가 databases 에 적힌 id 로 그 안에서 엔티티를 찾아 연결에 등록한다. 여기 없는 DB 는 엔티티 없이 연결된다.
// 라이브러리가 이 파일을 직접 읽지 않고 넘겨받는 이유: 라이브러리는 패키지로 따로 설치될 수 있어 앱의 파일 위치를 알 수 없다.
// 키가 연결 이름이 아니라 DB id 인 이유: 연결 이름은 앱마다 다르게 붙일 수 있지만 DB id 는 하나다.
// 값이 class 를 늘어놓은 배열이 아니라 DB 폴더의 목록인 이유: 두 DB 에 같은 이름의 테이블이 있으면
// class 이름이 같아 이 파일에서 함께 import 할 수 없다.
export const APPLICATION_ENTITIES: Record<
  string,
  DataSourceOptions["entities"]
> = {};

// 엔티티를 받을 때의 테이블 하나와 그 엔티티 소스의 지문.
// 엔티티가 없는 테이블(view, 기본 키로 쓸 컬럼이 없는 테이블)은 지문이 null 이다.
export interface ApplicationEntityFingerprint {
  schemaName: string;
  tableName: string;
  entityClassFingerprint: string | null;
}

// 받아 둔 엔티티가 Prism 의 어느 시점 것인지 적어 둔 곳. 키는 Prism DB id 다.
// 엔티티 파일의 글자는 Prism 의 엔티티 소스와 같지 않아(import 줄, 포매터가 바꾼 줄 모양) 파일에서 지문을 다시 계산할 수 없다.
// 그래서 받을 때 게이트웨이가 준 지문을 그대로 적어 둔다.
export const APPLICATION_ENTITY_FINGERPRINTS: Record<
  string,
  ApplicationEntityFingerprint[]
> = {};
