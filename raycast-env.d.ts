/* eslint-disable @typescript-eslint/no-empty-object-type */
declare namespace Preferences {
  interface Extension {
    apiKey?: string;
    defaultLimit?: string;
  }
}

interface ExtensionPreferences extends Preferences.Extension {}
