import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
//@prefix   // xpilot-prism.yaml 의 ingress 경로와 같아야 한다. 도메인은 경로를 떼지 않고 그대로 넘긴다.
//@prefix   app.setGlobalPrefix("__PREFIX__");
  // 포트는 코드에 적지 않고 PORT 로 받는다. Prism VM 은 할일마다 다른 번호를 넘긴다.
  await app.listen(process.env.PORT ?? __PORT__);
}
void bootstrap();
