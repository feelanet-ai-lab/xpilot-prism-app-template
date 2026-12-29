import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { Create__PASCAL_SINGULAR__Dto } from "../dto/create-__SINGULAR__.dto";
import { FindMany__PASCAL__QueryDto } from "../dto/find-many-__RESOURCE__.dto";
import { __PASCAL__Service } from "../service/__RESOURCE__.service";

// 요청을 받아 Service 메소드 하나를 부른다. 판단과 DB 접근은 여기서 하지 않는다.
// 행 하나를 가리키는 라우트(:id 조회 · 수정 · 삭제)는 이 테이블의 기본 키에 맞춰 더한다.
@Controller("__RESOURCE__")
export class __PASCAL__Controller {
  constructor(private readonly __CAMEL__Service: __PASCAL__Service) {}

  @Get()
  findMany(@Query() query: FindMany__PASCAL__QueryDto) {
    return this.__CAMEL__Service.findMany(query);
  }

  @Post()
  create(@Body() body: Create__PASCAL_SINGULAR__Dto) {
    return this.__CAMEL__Service.create(body);
  }
}
