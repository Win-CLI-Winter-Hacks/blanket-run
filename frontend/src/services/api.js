import axios from 'axios'
import { cleanDisplayName } from '../utils/display'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
  timeout: 10000,
})

let token
let onUnauthorized
export const setAccessToken = (value) => { token = value }
export const setUnauthorizedHandler = (handler) => { onUnauthorized = handler }
api.interceptors.request.use(config => {
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})
api.interceptors.response.use(
  response => response,
  error => {
    if (
      error.response?.status === 401 &&
      token &&
      onUnauthorized &&
      !error.config?.url?.includes('/auth/me')
    ) {
      onUnauthorized()
    }
    return Promise.reject(error)
  },
)

const data = (promise) => promise.then(r => r.data)
export const getAuthConfig = () => data(api.get('/auth/config'))
export const getAccount = () => data(api.get('/auth/me'))

export const getDonations        = ()       => data(api.get('/donations'))
export const createDonation      = (data)   => api.post('/donations', data).then(r => r.data)
export const editDonation        = (id, body) => data(api.patch(`/donations/${encodeURIComponent(id)}`, body))
export const getShelters         = ()       => data(api.get('/shelters')).then(rows =>
  rows.map(shelter => ({ ...shelter, priority: shelter.priority.toLowerCase() })),
)
const shelterBody = (body) => ({
  ...body,
  priority: body.priority[0].toUpperCase() + body.priority.slice(1),
})
export const createShelter = (body) => data(api.post('/shelters', shelterBody(body)))
export const editShelter = (id, body) => data(api.patch(`/shelters/${encodeURIComponent(id)}`, shelterBody(body)))
export const getDeliveries       = ()       => data(api.get('/deliveries'))
export const claimDelivery       = (data)   => api.post('/deliveries/claim', data).then(r => r.data)
export const updateDeliveryStatus = (data)  => api.patch('/deliveries/status', data).then(r => r.data)
export const getAllocationPlan = () => data(api.get('/allocations/recommendations'))
export const getRecommendations = () => getAllocationPlan().then(plan => plan.recommendations)

export const apiMessage = (err, fallback) =>
  cleanDisplayName(err.response?.data?.error?.message, fallback)
