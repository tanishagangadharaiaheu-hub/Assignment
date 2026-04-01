async function fetchWithConcurrency(urls = [], maxConcurrency = 10) {
    if (maxConcurrency <= 0 || !Number.isInteger(maxConcurrency)) {
        throw new Error("maxConcurrency must be greater than 0 and should be positive integer");
    }

    const result=new Array(urls.length)
    let currentUrlIndex=0
    async function fetchUrlWorker(){
        while(currentUrlIndex<urls.length){
            const index = currentUrlIndex++
            const url = urls[index]
            try{
                // Success and error handling are API-dependent and can be customized based on each API’s response format, status-code conventions, and business requirements.
                const response=await fetch(url)
                if (response.ok) {
                    result[index] =  {status:response.status, responseMessage:response.statusText, data: await response.json() } ;
                } else {
                    result[index] = {
                        status: response.status,
                        responseMessage: response.statusText,
                        data: null,
                    };
                }

            }catch(error){
                result[index] = {
                    status: error.status || null,
                    responseMessage: error.message,
                    data: null,
                  };
            }
        }
    }
    const startTime = Date.now();
    await Promise.all(
        Array.from({ length: Math.min(maxConcurrency, urls.length) }, fetchUrlWorker)
      );
    const totalTimeMs = Date.now() - startTime;
    console.log(`Fetched ${urls.length} URLs in ${totalTimeMs} ms`);
    return result;
}

module.exports = { fetchWithConcurrency };

