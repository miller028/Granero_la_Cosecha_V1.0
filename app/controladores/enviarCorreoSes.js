import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import dotenv from "dotenv";

dotenv.config();

let sesClient = new SESClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

async function enviarCorreo({ para, asunto, html, textoPlano }) {
  let params = {
    Source: process.env.SES_REMITENTE,
    Destination: {
      ToAddresses: [para],
    },
    Message: {
      Subject: {
        Data: asunto,
        Charset: "UTF-8",
      },
      Body: {
        Html: {
          Data: html,
          Charset: "UTF-8",
        },
        Text: {
          Data: textoPlano || asunto,
          Charset: "UTF-8",
        },
      },
    },
  };

  let comando = new SendEmailCommand(params);
  return await sesClient.send(comando);
}
export let methods = {
  enviarCorreo,
};
