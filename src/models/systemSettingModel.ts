/** A row of the `system_settings` table. */
export class SystemSettingModel {
  id: number;
  number: string;
  conversionRate: number;

  constructor(data: Partial<SystemSettingModel>) {
    Object.assign(this, data);
  }
}
