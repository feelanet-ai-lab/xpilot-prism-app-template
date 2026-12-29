import { OmitType } from "@feelanet/xpilot-prism-database";
import { __ENTITY_CLASS__ as __PASCAL_SINGULAR__Entity } from "__ENTITY_IMPORT__";

// 행을 만들 때 받는 값. 엔티티에서 서버가 정하는 속성(자동으로 매겨지는 기본 키 · 생성 시각 등)만 뺀다 — 그 이름을 배열에 적는다.
export class Create__PASCAL_SINGULAR__Dto extends OmitType(
  __PASCAL_SINGULAR__Entity,
  [] as const,
) {}
