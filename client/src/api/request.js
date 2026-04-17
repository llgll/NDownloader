import axios from 'axios'

const request = axios.create({
  baseURL: '/api',
  timeout: 30000
})

request.interceptors.response.use(
  (response) => {
    const { code, msg, data } = response.data
    if (code !== 200) {
      return Promise.reject(new Error(msg))
    }
    return { code, msg, data }
  },
  (error) => {
    return Promise.reject(error)
  }
)

export default request
