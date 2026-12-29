import { __PASCAL__Repository } from "./__RESOURCE__.repository";

describe("__PASCAL__Repository", () => {
  it("has the common read and write methods", () => {
    const repository = new __PASCAL__Repository();

    expect(repository).toHaveProperty("findMany");
    expect(repository).toHaveProperty("create");
  });
});
