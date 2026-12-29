import { CommonEntityRepository } from "@feelanet/xpilot-prism-database";
import { Injectable } from "@nestjs/common";
import { __ENTITY_CLASS__ as __PASCAL_SINGULAR__Entity } from "__ENTITY_IMPORT__";
import { Create__PASCAL_SINGULAR__Dto } from "../dto/create-__SINGULAR__.dto";
import { Update__PASCAL_SINGULAR__Dto } from "../dto/update-__SINGULAR__.dto";

// 이 테이블을 읽고 쓰는 단 하나의 자리. 조회 · 저장 메소드(findMany · findOne · create · update · softDelete 등)는
// CommonEntityRepository 가 준다. 여기에 조회 메소드를 더하지 않고, 조건은 부르는 쪽(Service)이 옵션으로 넘긴다.
@Injectable()
export class __PASCAL__Repository extends CommonEntityRepository(
  __PASCAL_SINGULAR__Entity,
  {
    createDto: Create__PASCAL_SINGULAR__Dto,
    updateDto: Update__PASCAL_SINGULAR__Dto,
  },
) {}
