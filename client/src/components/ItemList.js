import React from "react";
import { Button, Card, Tag } from "antd";
import { useDispatch } from "react-redux";

const ItemList = ({ item }) => {
  const dispatch = useDispatch();

  const handleAddTOCart = () => {
    if (item.isAvailable === false) {
      return;
    }

    dispatch({
      type: "ADD_TO_CART",
      payload: { ...item, quantity: 1 },
    });
  };

  return (
    <div className="item-card">
      <Card
        className="menu-card"
        cover={
          <img
            alt={item.name}
            src={item.image}
            className="menu-card-image"
          />
        }
      >
        <div className="menu-card-body">
          <div className="menu-card-head">
            <div>
              <h3 className="item-name">{item.name}</h3>
              <p className="menu-card-category">{item.category}</p>
            </div>
            <div className="menu-card-price-block">
              <span className="menu-card-price-label">Price</span>
              <span className="price">Rs. {item.price}</span>
            </div>
          </div>

          <div className="menu-card-actions">
            {item.isAvailable === false ? (
              <Tag color="red" className="menu-status-tag">Sold Out</Tag>
            ) : (
              <Tag color="green" className="menu-status-tag">Available</Tag>
            )}
            <Button className="add-to-cart" onClick={handleAddTOCart} disabled={item.isAvailable === false}>
              {item.isAvailable === false ? "Unavailable" : "Add +"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ItemList;
