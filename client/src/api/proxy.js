import request from './request'

export const testProxy = (data) => {
  return request.post('/proxy/test', data)
}

export const getProxySettings = () => {
  return request.get('/proxy/settings')
}

export const saveProxySettings = (data) => {
  return request.post('/proxy/settings', data)
}
