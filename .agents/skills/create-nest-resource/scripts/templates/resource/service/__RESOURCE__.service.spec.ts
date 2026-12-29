import { Test } from "@nestjs/testing";
import { getDataSourceToken } from "@nestjs/typeorm";
import { __PASCAL__Repository } from "../repository/__RESOURCE__.repository";
import { __PASCAL__Service } from "./__RESOURCE__.service";

describe("__PASCAL__Service", () => {
  const manager = {};
  const repository = { findMany: vi.fn(), create: vi.fn() };
  let service: __PASCAL__Service;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        __PASCAL__Service,
        { provide: getDataSourceToken("__CONNECTION__"), useValue: { manager } },
        { provide: __PASCAL__Repository, useValue: repository },
      ],
    }).compile();
    service = moduleRef.get(__PASCAL__Service);
  });

  it("reads the requested page", async () => {
    await service.findMany({ page: 3, perPage: 20 });

    expect(repository.findMany).toHaveBeenCalledWith(manager, {
      take: 20,
      skip: 40,
    });
  });
});
