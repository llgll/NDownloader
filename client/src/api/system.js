import request from './request'

export const getDiskInfo = () => {
  return request.get('/system/disk')
}

export const getSettings = () => {
  return request.get('/system/settings')
}

export const updateSettings = (data) => {
  return request.post('/system/settings', data)
}

export const getLogs = (lines = 100) => {
  return request.get('/system/logs', { params: { lines } })
}

export const clearLogs = () => {
  return request.delete('/system/logs')
}

export const getSystemStatus = () => {
  return request.get('/system/status')
}
