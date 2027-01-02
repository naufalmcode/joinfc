import { prisma, jakartaNow } from "@/lib/db/prisma";
import type { Formation } from "@prisma/client";
import type { IFormationRepository } from "@/lib/interfaces/repository.interfaces";

export class FormationRepository implements IFormationRepository {
  async findAll(): Promise<Formation[]> {
    return prisma.formation.findMany({ orderBy: [{ gameType: "asc" }, { name: "asc" }] });
  }

  async create(data: Omit<Formation, "id" | "createdAt">): Promise<Formation> {
    return prisma.formation.create({ data: { ...data, createdAt: jakartaNow() } });
  }

  async update(id: string, data: Omit<Formation, "id" | "createdAt">): Promise<Formation> {
    return prisma.formation.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await prisma.formation.delete({ where: { id } });
  }
}
