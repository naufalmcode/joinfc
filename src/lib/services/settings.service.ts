// SOLID: Dependency Inversion - depends on ISiteSettingsRepository, not concrete class
import type { SiteSettings } from "@prisma/client";
import type { ISiteSettingsService, PublicSiteSettings } from "@/lib/interfaces/service.interfaces";
import type { ISiteSettingsRepository } from "@/lib/interfaces/repository.interfaces";

/** GET /api/settings is public, so the admin password must never be part of it. */
function withoutPassword(settings: SiteSettings): PublicSiteSettings {
  const { adminPassword: _password, ...rest } = settings; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
}

const EDITABLE = [
  "siteName", "description", "logoUrl", "primaryColor", "secondaryColor", "accentColor",
  "instagramUrl", "whatsappUrl", "heroType", "heroImageUrl",
] as const;

export class SiteSettingsService implements ISiteSettingsService {
  constructor(private readonly repository: ISiteSettingsRepository) {}

  async getSettings(): Promise<PublicSiteSettings> {
    return withoutPassword(await this.repository.get());
  }

  async updateSettings(data: Partial<SiteSettings>): Promise<PublicSiteSettings> {
    // The password has its own route, which asks for the current one
    const allowed = Object.fromEntries(EDITABLE.filter((key) => key in data).map((key) => [key, data[key]]));
    return withoutPassword(await this.repository.upsert(allowed));
  }
}
