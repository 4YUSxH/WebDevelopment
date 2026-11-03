import express, { urlencoded } from "express"
import morgan from "morgan"
import fs from "fs"

const WORKING_DIR = "/workspace" // Because this folder is common for this and vite container

const app = express()

app.use(morgan("dev"))  
app.use(urlencoded({extended: true}))

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Hello from sandbox agent",
        status: "success"
    })
})

app.get("/list-files", async (req, res) => {
    const elements = await fs.promises.readdir(WORKING_DIR)

    res.status(200).json({
        message: "Elements in working directory",
        elements
    })
})

export default app