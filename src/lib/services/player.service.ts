import { Prisma, type Player } from "@prisma/client";
import type { IPlayerService } from "@/lib/interfaces/service.interfaces";
import type { IPlayerRepository } from "@/lib/interfaces/repository.interfaces";
import {
  cleanNickname,
  isValidBirth,
  isValidNickname,
  isValidUsername,
  nicknameKey,
  normalizeUsername,
} from "@/lib/player-rules";

/** `code` doubles as the translation key shown to the user. */
export class PlayerError extends Error {
  constructor(readonly code: string, readonly status: number) {
    super(code);
  }
}

/** Turns database errors into the matching PlayerError. */
function translate(err: unknown): unknown {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError)) return err;
  if (err.code === "P2002") {
    const onUsername = String(err.meta?.target).includes("username");
    return new PlayerError(onUsername ? "usernameTaken" : "nicknameTaken", 409);
  }
  if (err.code === "P2025") return new PlayerError("usernameNotFound", 404);
  return err;
}

export class PlayerService implements IPlayerService {
  constructor(private readonly playerRepo: IPlayerRepository) {}

  async list(): Promise<Player[]> {
    return this.playerRepo.findAll();
  }

  async findByUsername(raw: string): Promise<Player> {
    const player = await this.playerRepo.findByUsername(normalizeUsername(raw));
    if (!player) throw new PlayerError("usernameNotFound", 404);
    return player;
  }

  async isAvailable(query: { username?: string; nickname?: string; exceptId?: string }) {
    const free = (owner: Player | null) => !owner || owner.id === query.exceptId;
    const result: { username?: boolean; nickname?: boolean } = {};
    if (query.username !== undefined) {
      // Usernames never change, so one's own username is not "available" either
      result.username = !(await this.playerRepo.findByUsername(normalizeUsername(query.username)));
    }
    if (query.nickname !== undefined) {
      result.nickname = free(await this.playerRepo.findByNicknameKey(nicknameKey(query.nickname)));
    }
    return result;
  }

  async register(data: { username: string; nickname: string; birthMonth: number; birthYear: number }): Promise<Player> {
    const username = normalizeUsername(data.username);
    if (!isValidUsername(username)) throw new PlayerError("usernameInvalid", 400);
    if (!isValidNickname(data.nickname)) throw new PlayerError("nicknameInvalid", 400);
    if (!isValidBirth(data.birthMonth, data.birthYear)) throw new PlayerError("birthInvalid", 400);
    try {
      return await this.playerRepo.create({
        username,
        nickname: cleanNickname(data.nickname),
        nicknameKey: nicknameKey(data.nickname),
        birthMonth: data.birthMonth,
        birthYear: data.birthYear,
      });
    } catch (err) {
      throw translate(err);
    }
  }

  async rename(id: string, nickname: string): Promise<Player> {
    if (!isValidNickname(nickname)) throw new PlayerError("nicknameInvalid", 400);
    try {
      return await this.playerRepo.rename(id, cleanNickname(nickname), nicknameKey(nickname));
    } catch (err) {
      throw translate(err);
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.playerRepo.delete(id);
    } catch (err) {
      throw translate(err);
    }
  }
}
