import { ElMessageBox } from 'element-plus'
import useUserStore from '@/store/modules/user'

export async function handleTokenExpired() {
  const userStore = useUserStore()
  if (userStore.isTokenExpiredDialogShowing) {
    return
  }
  userStore.isTokenExpiredDialogShowing = true
  try {
    await ElMessageBox.confirm(
      `您已经登出，您可以取消留在此页面，或者重新登录!`,
      '登录失效',
      {
        confirmButtonText: '重新登录',
        cancelButtonText: '取消',
        type: 'warning',
      },
    )
    await userStore.logout()
  }
  catch {
  }
  finally {
    userStore.isTokenExpiredDialogShowing = false
  }
}
