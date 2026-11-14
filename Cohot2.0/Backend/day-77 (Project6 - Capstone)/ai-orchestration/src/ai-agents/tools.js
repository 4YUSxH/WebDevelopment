import axios from "axios";
import { tool } from "langchain";
import * as z from "zod";

export const listFiles = tool(
  async ({}) => {
    console.log("=================================");
    console.log("using list files tool");
    console.log("=================================");

    const response = await axios.get(
      "http://sandbox-service-01a1d428-fdbf-72f8-9d16-b436b9692d28:3000/list-files",
    );

    console.log("=================================");
    console.log("response from list files tool", response.data);
    console.log("=================================");

    return JSON.stringify(response.data.files);
  },
  {
    name: "list_files",
    description:
      "List all the files in the project directory. This is useful for understanding what files are available to work with.",
    schema: z.object({}),
  },
);

export const readFiles = tool(
  async ({ files }) => {
    console.log("Using read files tool:", files);

    const response = await axios.get(
      `http://sandbox-service-01a1d428-fdbf-72f8-9d16-b436b9692d28:3000/read-files`,
      {
        params: {
          files: files.join(","),
        },
      },
    );

    return JSON.stringify(response.data.files);
  },
  {
    name: "read_files",
    description: "Read the contents of specified project files.",
    schema: z.object({
      files: z.array(z.string()),
    }),
  },
);

export const updateFiles = tool(
  async ({ files }) => {
    console.log("=================================");
    console.log("using update files tool with files", files);
    console.log("=================================");

    const response = await axios.patch(
      "http://sandbox-service-01a1d428-fdbf-72f8-9d16-b436b9692d28:3000/update-files",
      {
        updates: files,
      },
    );
    console.log("=================================");
    console.log("response from update files tool", response.data);
    console.log("=================================");

    return JSON.stringify(response.data.results);
  },
  {
    name: "update_files",
    description:
      "Update the contents of specified files. This is useful for making changes to files based on the requirements of the task at hand. this tool can also use to create new files by providing a new file name in the file field and the content to be added in the content field.",
    schema: z.object({
      files: z
        .array(
          z.object({
            file: z
              .string()
              .describe("The absolute path of the file to update"),
            content: z
              .string()
              .describe(
                "The new content for the file, the content should support json format.",
              ),
          }),
        )
        .describe("The list of files to update and their new contents"),
    }),
  },
);
