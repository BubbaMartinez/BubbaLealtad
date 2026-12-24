/** Operación de un negocio (RF-13). */
export interface BusinessMetrics {
  customers: number;
  stampsToday: number;
  stampsMonth: number;
  rewardsAvailable: number;
  rewardsRedeemed: number;
}

/** Uso de toda la plataforma (RF-20). */
export interface PlatformMetrics {
  customers: number;
  stamps30Days: number;
  rewardsRedeemed: number;
  accounts: number;
  databaseBytes: number;
  imagesBytes: number;
}
