export const toolDefinitions = [
  {
    name: "web_search",

    description:
      "Search the web for relevant and reliable research sources.",

    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The web search query",
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },

  {
    name: "read_url",

    description:
      "Read and extract useful text from a URL returned by web_search.",

    input_schema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "The URL of the article to read",
        },
      },
      required: ["url"],
      additionalProperties: false,
    },
  },

  {
    name: "save_note",

    description:
      "Save an evidence-based research finding with its original source.",

    input_schema: {
      type: "object",
      properties: {
        title: {
          type: "string",
          description: "Brief title of the finding",
        },

        content: {
          type: "string",
          description: "Key findings and supporting evidence",
        },

        source_url: {
          type: "string",
          description: "URL of the source article",
        },

        source_title: {
          type: "string",
          description: "Title of the source article",
        },
      },

      required: [
        "title",
        "content",
        "source_url",
        "source_title",
      ],

      additionalProperties: false,
    },
  },

  {
    name: "compile_report",

    description:
      "Compile saved research notes into a structured report.",

    input_schema: {
      type: "object",

      properties: {
        report_title: {
          type: "string",
          description: "Title of the research report",
        },

        sections: {
          type: "array",

          items: {
            type: "object",

            properties: {
              heading: {
                type: "string",
              },

              note_titles: {
                type: "array",
                items: {
                  type: "string",
                },
              },

              content: {
                type: "string",
                description:
                  "Synthesized section content based on the notes",
              },
            },

            required: [
              "heading",
              "note_titles",
              "content",
            ],

            additionalProperties: false,
          },
        },
      },

      required: ["report_title", "sections"],
      additionalProperties: false,
    },
  },
];