import type { EntityOffsetPaginationQueryDto } from "@feelanet/xpilot-prism-database";
import { Type } from "class-transformer";
import { IsInt, Max, Min } from "class-validator";

// 한 번에 내보내는 행 수의 상한. 목록 요청 하나가 테이블 전체를 읽지 않게 한다.
const MAX_PER_PAGE = 100;

// 목록 조회의 쿼리스트링. page 는 1부터 센다.
export class FindMany__PASCAL__QueryDto
  implements EntityOffsetPaginationQueryDto
{
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PER_PAGE)
  perPage: number = 20;
}
