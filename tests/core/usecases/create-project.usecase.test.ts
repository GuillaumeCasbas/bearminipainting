import { CreateProjectUseCase } from "../../../src/core/usecases/create-project.usecase";
import { ProjectRepository } from "../../../src/core/ports/project.repository";
import { Project } from "../../../src/core/entities/Project";
import {
  ProjectNameNotUniqueError,
  ProjectNameRequiredError,
} from "../../../src/core/errors/project.errors";

describe("CreateProjectUseCase", () => {
  let lastFindByNameCall: string | null = null;
  let savedProject: Project | null = null;

  const mockRepository: ProjectRepository = {
    findById: async (_id: string): Promise<Project | null> => null,
    findByName: async (name: string): Promise<Project | null> => {
      lastFindByNameCall = name;
      return null;
    },
    save: async (project: Project): Promise<void> => {
      savedProject = project;
    },
    findAll: async (): Promise<Project[]> => [],
    delete: async (_id: string): Promise<void> => {},
  };

  const useCase = new CreateProjectUseCase(mockRepository);

  beforeEach(() => {
    lastFindByNameCall = null;
    savedProject = null;
    mockRepository.findByName = async (name: string) => {
      lastFindByNameCall = name;
      return null;
    };
  });

  describe("Project name uniqueness (BEA-92)", () => {
    it("should throw ProjectNameNotUniqueError if the name is already used", async () => {
      mockRepository.findByName = async () => new Project("1", "Space Marines");

      await expect(useCase.execute("Space Marines")).rejects.toBeInstanceOf(
        ProjectNameNotUniqueError,
      );
      expect(savedProject).toBeNull();
    });

    it("should explain that the name is already in use", async () => {
      mockRepository.findByName = async () => new Project("1", "Space Marines");

      await expect(useCase.execute("Space Marines")).rejects.toThrow(
        "This name is already in use",
      );
    });

    it("should look up the trimmed name", async () => {
      await useCase.execute("  Space Marines  ");

      expect(lastFindByNameCall).toBe("Space Marines");
    });
  });

  it("should create and save a project with a unique name", async () => {
    const result = await useCase.execute("New Project");

    expect(result).toBeInstanceOf(Project);
    expect(result.id).toBeDefined();
    expect(result.name).toBe("New Project");
    expect(result.units).toEqual([]);
    expect(savedProject).toBe(result);
  });

  it("should trim the project name", async () => {
    const result = await useCase.execute("  New Project  ");

    expect(result.name).toBe("New Project");
  });

  describe("Project name validation (BEA-18)", () => {
    it("should throw ProjectNameRequiredError if name is empty string", async () => {
      await expect(useCase.execute("")).rejects.toBeInstanceOf(ProjectNameRequiredError);
    });

    it("should throw ProjectNameRequiredError if name is whitespace-only", async () => {
      await expect(useCase.execute("   ")).rejects.toBeInstanceOf(ProjectNameRequiredError);
    });

    it("should throw ProjectNameRequiredError if name is null", async () => {
      // @ts-expect-error - Testing null input
      await expect(useCase.execute(null)).rejects.toBeInstanceOf(ProjectNameRequiredError);
    });

    it("should throw ProjectNameRequiredError if name is undefined", async () => {
      // @ts-expect-error - Testing undefined input
      await expect(useCase.execute(undefined)).rejects.toBeInstanceOf(ProjectNameRequiredError);
    });
  });
});
