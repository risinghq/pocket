import { AppRoot } from '@rising/app';
import { ToastProvider } from '@rising/ui';
import { quietFontAssets } from '@rising/ui/quiet';
import { AccountProvider } from './account/AccountProvider';
import { DataProvider } from './data/DataProvider';
import { openAppStore } from './data/openAppStore';
import { Root } from './Root';

export function App() {
  return (
    <AppRoot prepare={openAppStore} fonts={quietFontAssets}>
      {(store) => (
        <ToastProvider>
          <DataProvider store={store}>
            <AccountProvider store={store}>
              <Root />
            </AccountProvider>
          </DataProvider>
        </ToastProvider>
      )}
    </AppRoot>
  );
}
