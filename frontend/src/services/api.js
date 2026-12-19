import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
  timeout: 10000,
})

const safe = (promise) => promise.then(r => r.data).catch(() => [])

export const getDonations        = ()       => safe(api.get('/donations'))
export const createDonation      = (data)   => api.post('/donations', data).then(r => r.data)
export const getShelters         = ()       => safe(api.get('/shelters'))
export const createShelter       = (data)   => api.post('/shelters', data).then(r => r.data)
export const updateShelter       = (id, d)  => api.put(`/shelters/${id}`, d).then(r => r.data)
export const getDeliveries       = ()       => safe(api.get('/deliveries'))
export const claimDelivery       = (data)   => api.post('/deliveries/claim', data).then(r => r.data)
export const updateDeliveryStatus = (data)  => api.put(`/deliveries/${data.deliveryId}/status`, data).then(r => r.data)
export const getRecommendations  = ()       => safe(api.get('/allocations/recommend'))
