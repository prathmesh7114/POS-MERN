import React,{useEffect} from 'react';
import { Form, Input,Button } from 'antd';
import { Link,useNavigate } from 'react-router-dom';
import { message } from 'antd'; 
import axios from 'axios';
import { useDispatch } from 'react-redux';

const Login = () => {
    const dispatch = useDispatch();
    const Navigate = useNavigate();
    const handleSubmit =async (value) => {
        try {
            dispatch({
              type: "SHOW_LOADING",
            });
          const res = await axios.post("/api/users/login",value);
           message.success("user login Successfully");
           localStorage.setItem("auth",JSON.stringify(res.data));
           Navigate('/');
           
           dispatch({type: "HIDE_LOADING"});
          
          } catch (error) {
            dispatch({type: "HIDE_LOADING"});
            message.error("Login Failed. Invalid credentials or user not registered.")
            console.log(error);
          }
    };

    //currrently login user
    useEffect(() => {
      if(localStorage.getItem("auth")){
        localStorage.getItem("auth");
      Navigate('/');
      }
      
    },[Navigate]);
  return (
    <>
    <div className='register'>
        <div className='register-form'>
        <h1>POS APP</h1>
        <h3>Login Page</h3>
        <Form layout="vertical" onFinish={handleSubmit}>
        
          <Form.Item name="userId" label="User ID" rules={[{ required: true, message: "Please enter your User ID" }]}>
            <Input/>
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true, message: "Please enter Password" }]}>
            <Input type='password' />
          </Form.Item>
          
          <div className="d-flex justify-content-between">
            <p>
                Not a User Please 
                <Link to="/register"> Register Here !</Link>
            </p>
            <Button type="primary" htmlType="submit">
              Login
            </Button>
          </div>
        </Form>
    </div>
    </div>
    </>
  )
}

export default Login;
