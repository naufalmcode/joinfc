import type { JerseyLaunchWithRegistrations } from "@/lib/interfaces/repository.interfaces";

/** A jersey launch without the buyers' phone numbers. */
export function toPlayerJersey(launch: JerseyLaunchWithRegistrations) {
  return {
    ...launch,
    registrations: launch.registrations.map((r) => ({ ...r, phone: undefined })),
  };
}
