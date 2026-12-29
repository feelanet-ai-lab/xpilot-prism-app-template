import { Injectable } from "@nestjs/common";

// 이 리소스가 부르는 외부 API(다른 앱 · 외부 서비스)를 둔다. 외부 호출이 없으면 이 폴더를 지우고 모듈의 등록도 뺀다.
// 같은 레포지토리의 다른 앱은 주소를 코드에 적지 않고 환경변수 XPILOT_PRISM_URL_<앱 이름> 으로 부른다.
@Injectable()
export class __PASCAL__Proxy {}
