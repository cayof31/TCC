import axios from 'axios';

// const API_URL = 'http://192.168.1.24:3000'; casa
const API_URL = 'http://10.1.43.226:3000'; 


const api = axios.create({
  baseURL: API_URL,
});

export default api;