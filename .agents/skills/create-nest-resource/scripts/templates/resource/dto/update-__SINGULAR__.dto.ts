import { PartialType } from "@feelanet/xpilot-prism-database";
import { Create__PASCAL_SINGULAR__Dto } from "./create-__SINGULAR__.dto";

// 행을 고칠 때 받는 값. 만들 때의 값에서 준 것만 바꾼다. 컬럼을 NULL 로 바꾸는 일은 Repository 의 setNull 로 한다.
export class Update__PASCAL_SINGULAR__Dto extends PartialType(
  Create__PASCAL_SINGULAR__Dto,
) {}
