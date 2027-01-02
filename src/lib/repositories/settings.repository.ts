// SOLID: Single Responsibility - only handles SiteSettings data access
import { prisma, jakartaNow } from "@/lib/db/prisma";
import type { SiteSettings } from "@prisma/client";
import type { ISiteSettingsRepository } from "@/lib/interfaces/repository.interfaces";

export class SiteSettingsRepository implements ISiteSettingsRepository {
  async get(): Promise<SiteSettings> {
    const saved = await prisma.siteSettings.findUnique({ where: { id: "default" } });
    if (saved) return saved;
    // Another visitor may be creating the row at this very moment
    await prisma.siteSettings.createMany({ data: [{ id: "default", createdAt: jakartaNow() }], skipDuplicates: true });
    return prisma.siteSettings.findUniqueOrThrow({ where: { id: "default" } });
  }

  async upsert(data: Partial<SiteSettings>): Promise<SiteSettings> {
    return prisma.siteSettings.upsert({
      where: { id: "default" },
      update: data,
      create: { id: "default", ...data } as SiteSettings,
    });
  }
}
