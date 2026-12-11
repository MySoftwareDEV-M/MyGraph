import React from 'react'
import ReactDOM from 'react-dom/client'
import './styles.css'
import App from './app'

const container = document.getElementById('root')

if (container) {
    ReactDOM.createRoot(container).render(<App />)
}
