import { ElMessageBox } from 'element-plus'
import useSettingsStore from './settings'
import useRouteStore from './route'
import useMenuStore from './menu'
import useTabbarStore from './tabbar'
import useKeepAliveStore from './keepAlive'
import router from '@/router'
import { getLocal, removeLocal, setLocal } from '@/utils/storage'
import { loginApi } from '@/api/modules/login'
import { editPasswordApi, getAuthPermissionListApi } from '@/api/modules/auth'
import type { ReqLoginForm } from '@/api/interface/modules/login'

let isLogoutProcessing = false
let isReloginDialogShowing = false

const useUserStore = defineStore(
  // 唯一ID
  'user',
  () => {
    const settingsStore = useSettingsStore()
    const routeStore = useRouteStore()
    const menuStore = useMenuStore()
    const tabbarStore = useTabbarStore()
    const keepAliveStore = useKeepAliveStore()

    const account = ref<string>(getLocal('account') ?? '')
    const token = ref<string | null | undefined>(getLocal('token') ?? '')
    const avatar = ref<string>(getLocal('avatar') ?? '')
    const permissions = ref<string[]>([])
    const isLogin = computed(() => {
      if (token.value) {
        return true
      }
      return false
    })

    function toLogin(redirect?: string) {
      router.replace({
        name: 'login',
        query: {
          ...(redirect && redirect !== settingsStore.settings.home.fullPath && { redirect }),
        },
      })
    }

    function clearLoginStatus() {
      removeLocal('account')
      removeLocal('token')
      removeLocal('avatar')
      account.value = ''
      token.value = ''
      avatar.value = ''
      permissions.value = []
      routeStore.removeRoutes()
      menuStore.setActived(0)
      tabbarStore.clean()
      keepAliveStore.clean()
    }

    // 登录
    async function login(data: ReqLoginForm) {
      const res = await loginApi(data)
      setLocal('account', res.data.account)
      setLocal('token', res.data.token)
      setLocal('avatar', res.data.avatar)
      account.value = res.data.account
      token.value = res.data.token
      avatar.value = res.data.avatar
    }
    // 登出
    async function logout(redirect = router.currentRoute.value.fullPath) {
      if (isLogoutProcessing) {
        return
      }
      isLogoutProcessing = true
      try {
        clearLoginStatus()
        toLogin(redirect)
      }
      finally {
        setTimeout(() => {
          isLogoutProcessing = false
        }, 500)
      }
    }
    // 统一处理token过期/登录失效（全局共享防重）
    async function handleTokenExpired() {
      if (isReloginDialogShowing) {
        return
      }
      isReloginDialogShowing = true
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
        await logout()
      }
      catch {
      }
      finally {
        isReloginDialogShowing = false
      }
    }
    // 获取权限
    async function getPermissions() {
      const res = await getAuthPermissionListApi()
      permissions.value = res.data.permissions
    }
    // 修改密码
    async function editPassword(data: {
      password: string
      newpassword: string
    }) {
      await editPasswordApi(data)
    }

    return {
      account,
      token,
      avatar,
      permissions,
      isLogin,
      login,
      logout,
      getPermissions,
      editPassword,
      clearLoginStatus,
      toLogin,
      handleTokenExpired,
    }
  },
)

export default useUserStore
