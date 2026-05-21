
const content1 = `I've recorded your beneficiaries: your wife Taiba and daughter Qinza will split the majority of your assets.
||ACTION:{"name":"Taiba","relationship":"spouse","type":"individual","percentage":50,"gender":"female"}||
||ACTION:{name:'Qinza', "relationship":"daughter", 'percentage':50} ||`;

const content2 = `
<action>
{
  "name": "Taiba",
  "percentage": 50
}
</action>
`;

function testRegex(content) {
    console.log("--- Testing Content ---");
    // Original Regex
    const primaryRegex = /\|\|ACTION:\s*([\s\S]*?)\s*\|\|/g;
    let match;
    while ((match = primaryRegex.exec(content)) !== null) {
        console.log("Match Original:", match[1]);
        try {
            JSON.parse(match[1]);
            console.log("JSON Parse: OK");
        } catch (e) {
            console.log("JSON Parse: FAIL", e.message);
        }
    }

    // XML Regex
    const xmlRegex = /<action>\s*([\s\S]*?)\s*<\/action>/gi;
    while ((match = xmlRegex.exec(content)) !== null) {
        console.log("Match XML:", match[1]);
        try {
            JSON.parse(match[1]);
            console.log("JSON Parse: OK");
        } catch (e) {
            console.log("JSON Parse: FAIL", e.message);
        }
    }
}

testRegex(content1);
testRegex(content2);
