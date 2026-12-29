import { Injectable } from "@nestjs/common";
import { InjectPrismDataSource } from "@feelanet/xpilot-prism-database";
import { DataSource } from "typeorm";
import { Create__PASCAL_SINGULAR__Dto } from "../dto/create-__SINGULAR__.dto";
import { FindMany__PASCAL__QueryDto } from "../dto/find-many-__RESOURCE__.dto";
import { __PASCAL__Repository } from "../repository/__RESOURCE__.repository";

// 이 리소스의 규칙과 흐름을 둔다. DB 는 Repository 로만 다룬다 — dataSource.getRepository · QueryBuilder 를 직접 부르지 않는다.
// Repository 의 모든 메소드는 EntityManager 를 먼저 받는다. 한 번의 쿼리면 dataSource.manager 를,
// 여러 쿼리를 한 단위로 묶을 때는 QueryRunner 로 트랜잭션을 열고 queryRunner.manager 를 넘긴다.
@Injectable()
export class __PASCAL__Service {
  constructor(
    @InjectPrismDataSource("__CONNECTION__")
    private readonly dataSource: DataSource,
    private readonly __CAMEL__Repository: __PASCAL__Repository,
  ) {}

  findMany(query: FindMany__PASCAL__QueryDto) {
    return this.__CAMEL__Repository.findMany(this.dataSource.manager, {
      take: query.perPage,
      skip: (query.page - 1) * query.perPage,
    });
  }

  create(body: Create__PASCAL_SINGULAR__Dto) {
    return this.__CAMEL__Repository.create(this.dataSource.manager, body);
  }
}
