import { createRouter, createWebHistory } from 'vue-router'
import Tasks from '../views/Tasks.vue'
import Completed from '../views/Completed.vue'
import Settings from '../views/Settings.vue'
import Logs from '../views/Logs.vue'
import TaskDetail from '../views/TaskDetail.vue'

const routes = [
  {
    path: '/',
    redirect: '/tasks'
  },
  {
    path: '/tasks',
    name: 'Tasks',
    component: Tasks
  },
  {
    path: '/completed',
    name: 'Completed',
    component: Completed
  },
  {
    path: '/settings',
    name: 'Settings',
    component: Settings
  },
  {
    path: '/logs',
    name: 'Logs',
    component: Logs
  },
  {
    path: '/task/:id',
    name: 'TaskDetail',
    component: TaskDetail
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
