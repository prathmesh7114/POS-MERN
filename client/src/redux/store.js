import {createStore,combineReducers,applyMiddleware} from 'redux'

import thunk from 'redux-thunk'

import {composeWithDevTools} from 'redux-devtools-extension'
import { rootReducer } from './rootReducer'

const finalReducer = combineReducers({
    rootReducer
})

const initialState = undefined;

const Middleware = [thunk]

const store = createStore(finalReducer,initialState,composeWithDevTools(applyMiddleware(...Middleware)));



export default store
