import { Test } from "@nestjs/testing";
import { __PASCAL__Service } from "../service/__RESOURCE__.service";
import { __PASCAL__Controller } from "./__RESOURCE__.controller";

describe("__PASCAL__Controller", () => {
  const service = { findMany: vi.fn(), create: vi.fn() };
  let controller: __PASCAL__Controller;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [__PASCAL__Controller],
      providers: [{ provide: __PASCAL__Service, useValue: service }],
    }).compile();
    controller = moduleRef.get(__PASCAL__Controller);
  });

  it("returns what the service finds", async () => {
    const found = { values: [], count: 0 };
    service.findMany.mockResolvedValue(found);

    await expect(controller.findMany({ page: 1, perPage: 20 })).resolves.toBe(
      found,
    );
  });
});
