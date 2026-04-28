const initialState = {
    loading:false,
    cartItems: localStorage.getItem("cartItems")
        ? JSON.parse(localStorage.getItem("cartItems"))
        : [],
};

export const rootReducer = (state = initialState, action) => {
    switch (action.type) {
        case "SHOW_LOADING":
            return {
                ...state,
                loading: true, 
            };
        case "HIDE_LOADING":
            return {
                ...state,
                loading: false,
            };
            case "ADD_TO_CART":
                const existingItem = state.cartItems.find(i => i._id === action.payload._id);
                if (existingItem) {
                  return {
                    ...state,
                    cartItems: state.cartItems.map(i =>
                      i._id === action.payload._id ? { ...i, quantity: i.quantity + 1 } : i
                    ),
                  };
                } else {
                  return {
                    ...state,
                    cartItems: [...state.cartItems, { ...action.payload, quantity: 1 }],
                  };
                }
              
        case "UPDATE_CART":
        return {
            ...state,
            cartItems : state.cartItems.map((item) => item._id === action.payload._id ? {...item,quantity: action.payload.quantity} : item 
            ),
        };
        case "DELETE_FROM_CART":
            return {
                ...state,
                cartItems: state.cartItems.filter((item) => item._id !== action.payload._id ),
            };
            case "CLEAR_CART":
                return {
                    ...state,
                    cartItems: [], // Empty cart after bill generation
                };
        default:
            return state;
    }
};
