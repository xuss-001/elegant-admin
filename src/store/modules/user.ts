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
    const isTokenExpiredDialogShowing = ref(false)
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
      isTokenExpiredDialogShowing.value = false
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
    // 切换账号（用于权限演示页面的账号切换功能）
    async function switchAccount(data: ReqLoginForm) {
      clearLoginStatus()
      await login(data)
      settingsStore.settings.app.enablePermission && await getPermissions()
      tabbarStore.initHomeTab()
      router.replace({
        path: settingsStore.settings.home.fullPath,
      })
    }

    return {
      account,
      token,
      avatar,
      permissions,
      isTokenExpiredDialogShowing,
      isLogin,
      login,
      logout,
      getPermissions,
      editPassword,
      clearLoginStatus,
      toLogin,
      switchAccount,
    }
  },
)

export default useUserStore
