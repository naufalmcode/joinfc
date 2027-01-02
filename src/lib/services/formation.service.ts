import { Prisma, type Formation } from "@prisma/client";
import type { IFormationRepository } from "@/lib/interfaces/repository.interfaces";
import { checkFormation, parseSlots } from "@/lib/custom-formation";
import { PlayerError } from "@/lib/services/player.service";

export class FormationService {
  constructor(private readonly repository: IFormationRepository) {}

  async getAll(): Promise<Formation[]> {
    return this.repository.findAll();
  }

  /** Creates a formation, or changes the one with `id`. */
  async save(data: { name: string; gameType: string; slots: unknown }, id?: string): Promise<Formation> {
    const slots = parseSlots(data.slots);
    const problem = checkFormation(data.name, data.gameType, slots);
    if (problem) throw new PlayerError(problem.error, 400);
    const row = { name: data.name.trim(), gameType: data.gameType, slots: JSON.stringify(slots) };
    return this.translate(() => (id ? this.repository.update(id, row) : this.repository.create(row)));
  }

  async delete(id: string): Promise<void> {
    await this.translate(() => this.repository.delete(id));
  }

  private async translate<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") throw new PlayerError("formationNameTaken", 409);
        if (err.code === "P2025") throw new PlayerError("formationGone", 404);
      }
      throw err;
    }
  }
}
