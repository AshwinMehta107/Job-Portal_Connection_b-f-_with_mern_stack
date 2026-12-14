const express = require("express");
const app = express(); 
const cors = require("cors");

app.use(cors());

app.get("/test",function(req,res){
    res.send(" Hey whats going on ")
})
/*ports as per slides port */

app.listen(5000,()=>{
    console.log("Server run ho rha h ")
})