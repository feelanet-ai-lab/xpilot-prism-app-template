import { Injectable } from "@nestjs/common";

// 요청과 무관하게 도는 일(주기 작업 · 큐 메시지 처리)을 둔다. 그런 일이 없으면 이 폴더를 지우고 모듈의 등록도 뺀다.
@Injectable()
export class __PASCAL__Processor {}
