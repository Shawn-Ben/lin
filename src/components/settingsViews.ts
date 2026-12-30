export type SettingsView = 'settings' | 'reminders' | 'reminder' | 'streak' | 'rest' | 'bukas' | 'blocked' | 'data' | 'privacy' | 'delete' | 'model'
export const SETTINGS_TITLE: Record<SettingsView, string> = {
  settings: 'Settings',
  reminders: 'Reminders',
  reminder: 'Reminder',
  streak: 'Streak warning',
  rest: 'Rest timer',
  bukas: 'Bukas',
  blocked: 'Blocked people',
  data: 'Your data',
  privacy: 'Privacy',
  delete: 'Delete my account',
  model: 'About the 3D body',
}
// Where the back button goes. Everything else goes back to Settings.
export const SETTINGS_BACK: Partial<Record<SettingsView, SettingsView>> = { reminder: 'reminders', streak: 'reminders', privacy: 'data', delete: 'data' }
