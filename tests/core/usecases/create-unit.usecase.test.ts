import { CreateUnitUseCase } from "../../../src/core/usecases/create-unit.usecase";
import { UnitRepository } from "../../../src/core/ports/unit.repository";
import { Unit } from "../../../src/core/entities/Unit";
import { DEFAULT_TODOS } from "../../../src/core/constants/default-todos";
import { UnitNameEmptyError, UnitNameNotUniqueError } from "../../../src/core/errors";

describe("CreateUnitUseCase", () => {
  const PROJECT_ID = "project-123";
  const VALID_NAME = "Intercessor";

  let mockRepository: UnitRepository;
  let useCase: CreateUnitUseCase;

  beforeEach(() => {
    mockRepository = {
      findById: async (): Promise<Unit | null> => null,
      findByProjectIdAndName: async (): Promise<Unit | null> => null,
      create: async (): Promise<void> => {},
      update: async (): Promise<void> => {},
      delete: async (): Promise<void> => {},
    };
    useCase = new CreateUnitUseCase(mockRepository);
  });

  // === SUCCESS CASES ===

  it("should create a unit with a valid name", async () => {
    const result = await useCase.execute(VALID_NAME, PROJECT_ID);

    expect(result).toBeInstanceOf(Unit);
    expect(result.name).toBe(VALID_NAME);
    expect(result.projectId).toBe(PROJECT_ID);
    expect(result.id).toBeDefined();
    expect(result.notes).toBe("");
    expect(result.todos.length).toBe(DEFAULT_TODOS.length);
    expect(result.todos.every((todo) => todo.status === "TODO")).toBe(true);
  });

  it("should trim the unit name", async () => {
    const result = await useCase.execute("  Intercessor  ", PROJECT_ID);

    expect(result.name).toBe("Intercessor");
  });

  it("should create unit with default todos in correct order", async () => {
    const result = await useCase.execute(VALID_NAME, PROJECT_ID);

    expect(result.todos.length).toBe(DEFAULT_TODOS.length);
    DEFAULT_TODOS.forEach((todoConfig, index) => {
      expect(result.todos[index].label).toBe(todoConfig.label);
      expect(result.todos[index].order).toBe(todoConfig.order);
    });
  });

  // === ERROR CASES ===

  it("should throw UnitNameEmptyError when name is empty", async () => {
    await expect(useCase.execute("", PROJECT_ID)).rejects.toBeInstanceOf(UnitNameEmptyError);
  });

  it("should throw UnitNameEmptyError when name is whitespace only", async () => {
    await expect(useCase.execute("   ", PROJECT_ID)).rejects.toBeInstanceOf(UnitNameEmptyError);
  });

  // === NAME UNIQUENESS (BEA-92) ===

  it("should throw UnitNameNotUniqueError when the name already exists in the project", async () => {
    const existingUnit = new Unit("existing-id", VALID_NAME, PROJECT_ID, [], "");
    let created = false;
    mockRepository.findByProjectIdAndName = async (_projectId, name) =>
      name === VALID_NAME ? existingUnit : null;
    mockRepository.create = async () => {
      created = true;
    };

    await expect(useCase.execute(VALID_NAME, PROJECT_ID)).rejects.toBeInstanceOf(
      UnitNameNotUniqueError,
    );
    await expect(useCase.execute(VALID_NAME, PROJECT_ID)).rejects.toThrow(
      "This name is already in use",
    );
    expect(created).toBe(false);
  });

  // === REPOSITORY CALL VERIFICATION ===

  it("should look up the trimmed name within the project", async () => {
    let findCalledWith: { projectId: string; name: string } | null = null;
    mockRepository.findByProjectIdAndName = async (projectId, name) => {
      findCalledWith = { projectId, name };
      return null;
    };

    await useCase.execute("  Intercessor  ", PROJECT_ID);

    expect(findCalledWith).toEqual({ projectId: PROJECT_ID, name: VALID_NAME });
  });

  it("should call create with the created unit", async () => {
    let createdUnit: Unit | null = null;
    mockRepository.create = async (unit: Unit): Promise<void> => {
      createdUnit = unit;
    };

    await useCase.execute(VALID_NAME, PROJECT_ID);

    expect(createdUnit).not.toBeNull();
    expect(createdUnit!.name).toBe(VALID_NAME);
    expect(createdUnit!.projectId).toBe(PROJECT_ID);
  });
});
