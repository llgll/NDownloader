import request from './request'

export const getTasks = (params) => {
  return request.get('/tasks', { params })
}

export const getTask = (id) => {
  return request.get(`/tasks/${id}`)
}

export const getTaskDetail = (id) => {
  return request.get(`/tasks/${id}`)
}

export const createTask = (data) => {
  return request.post('/tasks', data)
}

export const batchCreateTasks = (data) => {
  return request.post('/tasks/batch', data)
}

export const startTask = (id) => {
  return request.post(`/tasks/${id}/start`)
}

export const pauseTask = (id) => {
  return request.post(`/tasks/${id}/pause`)
}

export const resumeTask = (id) => {
  return request.post(`/tasks/${id}/resume`)
}

export const deleteTask = (id, deleteFile = false) => {
  return request.delete(`/tasks/${id}`, { params: { deleteFile } })
}

export const batchDeleteTasks = (ids, deleteFile = false) => {
  return request.post('/tasks/batch-delete', { ids, deleteFile })
}

export const batchPauseTasks = (ids) => {
  return request.post('/tasks/batch-pause', { ids })
}

export const restartTask = (id) => {
  return request.post(`/tasks/${id}/restart`)
}
