import { Module } from "@nestjs/common";
import { __PASCAL__Controller } from "./controller/__RESOURCE__.controller";
import { __PASCAL__Processor } from "./processor/__RESOURCE__.processor";
import { __PASCAL__Proxy } from "./proxy/__RESOURCE__.proxy";
import { __PASCAL__Repository } from "./repository/__RESOURCE__.repository";
import { __PASCAL__Service } from "./service/__RESOURCE__.service";

// DB 연결("__CONNECTION__")은 앱의 루트 모듈이 PrismDatabaseModule.forRoot 로 등록한다. 여기서 다시 등록하지 않는다.
@Module({
  controllers: [__PASCAL__Controller],
  providers: [
    __PASCAL__Service,
    __PASCAL__Repository,
    __PASCAL__Processor,
    __PASCAL__Proxy,
  ],
})
export class __PASCAL__Module {}
