import React,{useEffect} from 'react';
import { Form, Input,Button } from 'antd';
import { Link,useNavigate } from 'react-router-dom';
import { message } from 'antd'; 
import axios from 'axios';
import { useDispatch } from 'react-redux';
const Register = () => {
    const dispatch = useDispatch();
    const Navigate = useNavigate();

    const handleSubmit =async (value) => {
      console.log(value)
         
        try {
            dispatch({
              type: "SHOW_LOADING",
            });
           await axios.post("/api/users/register", value);
           message.success("Registration Successfully")
           Navigate('/login');
           dispatch({type: "HIDE_LOADING"});
          
          } catch (error) {
            dispatch({type: "HIDE_LOADING"});
            message.error("Something Went Wrong")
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
        <h3>Register Page</h3>
        <Form layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="name" label="Name" rules={[{ required: true, message: "Please enter your name" }]}>
            <Input/>
          </Form.Item>
          <Form.Item name="userId" label="User ID"  rules={[{ required: true, message: "Please enter your User ID" }]}>
            <Input/>
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[
          { required: true, message: "Please enter a password" },
          { min: 8, message: "Password must be at least 8 characters long" },
          { 
            pattern: /[A-Z]/, 
            message: "Password must include at least one uppercase letter"
          },
          { 
            pattern: /[a-z]/, 
            message: "Password must include at least one lowercase letter"
          },
          { 
            pattern: /[0-9]/, 
            message: "Password must include at least one number"
          },
          { 
            pattern: /[@$!%*?&]/, 
            message: "Password must include at least one special character (@$!%*?&)"
          }
        ]}>
            <Input type='password' />
          </Form.Item>
          
          <div className="d-flex justify-content-between">
            <p>
                Already Register Please 
                <Link to="/login"> Login Here !</Link>
            </p>
            <Button type="primary" htmlType="submit">
              Register
            </Button>
          </div>
        </Form>
    </div>
    </div>
    </>
  )
}

export default Register;
