export const CATEGORY_TO_DEPARTMENT: Record<string, string> = {
  GARBAGE: "SANITATION",
  ROAD_DAMAGE: "ROAD_INFRASTRUCTURE",
  DRAINAGE: "DRAINAGE",
  WATER_LEAKAGE: "WATER_MANAGEMENT",
};

export const ALLOWED_CATEGORIES = Object.keys(CATEGORY_TO_DEPARTMENT);

export const DEPARTMENTS = [
  { code: "SANITATION", name: "Sanitation", isActive: true },
  { code: "ROAD_INFRASTRUCTURE", name: "Road Infrastructure", isActive: true },
  { code: "DRAINAGE", name: "Drainage", isActive: true },
  { code: "WATER_MANAGEMENT", name: "Water Management", isActive: true },
];

export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MIN_IMAGES_PER_SUBMISSION = 1;
export const MAX_IMAGES_PER_SUBMISSION = 3;
export const DEFAULT_PAGE_SIZE = 25;
