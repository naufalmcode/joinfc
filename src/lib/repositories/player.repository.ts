import { prisma, jakartaNow } from "@/lib/db/prisma";
import type { Player } from "@prisma/client";
import type { IPlayerRepository } from "@/lib/interfaces/repository.interfaces";

export class PlayerRepository implements IPlayerRepository {
  async findAll(): Promise<Player[]> {
    return prisma.player.findMany({ orderBy: { createdAt: "desc" } });
  }

  async findById(id: string): Promise<Player | null> {
    return prisma.player.findUnique({ where: { id } });
  }

  async findByUsername(username: string): Promise<Player | null> {
    return prisma.player.findUnique({ where: { username } });
  }

  async findByNicknameKey(nicknameKey: string): Promise<Player | null> {
    return prisma.player.findUnique({ where: { nicknameKey } });
  }

  async create(data: Omit<Player, "id" | "createdAt" | "updatedAt">): Promise<Player> {
    return prisma.player.create({ data: { ...data, createdAt: jakartaNow() } });
  }

  async rename(id: string, nickname: string, nicknameKey: string): Promise<Player> {
    // Registrations keep a copy of the name, so lists and reports follow along
    const [player] = await prisma.$transaction([
      prisma.player.update({ where: { id }, data: { nickname, nicknameKey } }),
      prisma.eventRegistration.updateMany({ where: { playerId: id }, data: { name: nickname } }),
    ]);
    return player;
  }

  async delete(id: string): Promise<void> {
    await prisma.player.delete({ where: { id } });
  }
}
