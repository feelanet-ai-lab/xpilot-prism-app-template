import { OmitType } from "@feelanet/xpilot-prism-database";
import { __ENTITY_CLASS__ as __PASCAL_SINGULAR__Entity } from "__ENTITY_IMPORT__";

// 행 하나를 응답으로 내보낼 때의 모양. 밖으로 내보내지 않을 속성의 이름을 배열에 적는다.
export class FindOne__PASCAL_SINGULAR__ResponseDto extends OmitType(
  __PASCAL_SINGULAR__Entity,
  [] as const,
  { keepNull: true },
) {}
