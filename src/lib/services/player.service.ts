import { Prisma, type Player } from "@prisma/client";
import type { IPlayerService } from "@/lib/interfaces/service.interfaces";
import type { IPlayerRepository } from "@/lib/interfaces/repository.interfaces";
import {
  cleanNickname,
  isExampleUsername,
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

/** Everyone sees the nickname, so it must not give away the username, which is the login key. */
function checkNickname(nickname: string, username: string): void {
  if (!isValidNickname(nickname)) throw new PlayerError("nicknameInvalid", 400);
  if (nicknameKey(nickname) === username.toLowerCase()) throw new PlayerError("nicknameIsUsername", 400);
}

export class PlayerService implements IPlayerService {
  constructor(private readonly playerRepo: IPlayerRepository) {}

  async list(): Promise<Player[]> {
    return this.playerRepo.findAll();
  }

  async findByUsername(raw: string): Promise<Player> {
    const username = normalizeUsername(raw);
    // The database refuses control characters
    const known = /^[\x21-\x7e]{1,20}$/.test(username);
    // Accounts from before capitals were required are stored in lower case
    const player = known
      ? (await this.playerRepo.findByUsername(username)) ?? (await this.playerRepo.findByUsername(username.toLowerCase()))
      : null;
    if (!player) throw new PlayerError("usernameNotFound", 404);
    return player;
  }

  async isAvailable(query: { username?: string; nickname?: string; exceptId?: string }) {
    const result: { username?: boolean; nickname?: boolean } = {};
    if (query.username !== undefined) {
      // Usernames never change, so one's own username is not "available" either
      const username = normalizeUsername(query.username);
      result.username = isValidUsername(username) && !isExampleUsername(username) && !(await this.playerRepo.findByUsername(username));
    }
    if (query.nickname !== undefined) {
      const owner = isValidNickname(query.nickname) ? await this.playerRepo.findByNicknameKey(nicknameKey(query.nickname)) : undefined;
      result.nickname = owner === null || (owner !== undefined && owner.id === query.exceptId);
    }
    return result;
  }

  async register(data: { username: string; nickname: string; birthMonth: number; birthYear: number }): Promise<Player> {
    const username = normalizeUsername(data.username);
    if (!isValidUsername(username)) throw new PlayerError("usernameInvalid", 400);
    if (isExampleUsername(username)) throw new PlayerError("usernameExample", 400);
    checkNickname(data.nickname, username);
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
    const player = await this.playerRepo.findById(id);
    if (!player) throw new PlayerError("usernameNotFound", 404);
    checkNickname(nickname, player.username);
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
