import { useRoutePermission } from '@sparkzxl/ui-components';
import { useUserStore } from '@/store';

export default function usePermission() {
  const userStore = useUserStore();
  const { accessRouter } = useRoutePermission({ getRoles: () => userStore.roles });
  return {
    accessRouter,
  };
}
